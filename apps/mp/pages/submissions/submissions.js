const { request } = require('../../utils/api');
const { getAccessToken } = require('../../utils/auth');
const { waitMinLoading } = require('../../utils/loading');
const { formatTime } = require('../../utils/time');

const PAGE_SIZE = 20;

function deviceSummary(devices) {
  const list = Array.isArray(devices) ? devices : [];
  if (!list.length) return '暂无设备明细';
  return list
    .map((d) => {
      const qty = d.qty > 1 ? ` ×${d.qty}` : '';
      return `${d.name || '设备'}${qty}`;
    })
    .join('、');
}

const { shareAppMessage, shareTimeline } = require('../../utils/share');
Page({
  data: {
    loggedIn: false,
    tab: 'all',
    list: [],
    page: 1,
    total: 0,
    loading: false,
    loadingMore: false,
    hasMore: true,
    empty: false,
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
    const loadingKey = append ? 'loadingMore' : 'loading';
    const startedAt = Date.now();
    this.setData({ [loadingKey]: true });

    const tab = this.data.tab || 'all';
    const qs = `tab=${encodeURIComponent(tab)}&page=${page}&pageSize=${PAGE_SIZE}`;

    return request({ path: `/v1/mp/leads?${qs}`, auth: true })
      .then((data) => {
        const raw = (data && data.list) || [];
        const mapped = raw.map((item) => ({
          ...item,
          createdAtText: formatTime(item.createdAt),
          devicesText: deviceSummary(item.devices),
          statusClass:
            item.followStatus === 'contracted'
              ? 'signed'
              : item.followStatus === 'invalid'
                ? 'closed'
                : 'waiting',
        }));
        const list = append ? this.data.list.concat(mapped) : mapped;
        const total = Number((data && data.total) || 0);
        return waitMinLoading(startedAt, append ? 280 : undefined).then(() => {
          this.setData({
            list,
            page,
            total,
            hasMore: list.length < total,
            empty: list.length === 0,
            [loadingKey]: false,
          });
        });
      })
      .catch((e) =>
        waitMinLoading(startedAt, append ? 280 : undefined).then(() => {
          this.setData({ [loadingKey]: false });
          if (!append) this.setData({ empty: true, list: [] });
          wx.showToast({ title: (e && e.message) || '加载失败', icon: 'none' });
        })
      );
  },

  onTab(e) {
    const tab = e.currentTarget.dataset.tab || 'all';
    if (tab === this.data.tab) return;
    this.setData({ tab });
    if (this.data.loggedIn) this.reload();
  },

  goLogin() {
    getApp().globalData.loginRedirect = '/pages/submissions/submissions';
    wx.navigateTo({ url: '/pages/login/login' });
  },

  goOrders() {
    wx.navigateTo({ url: '/pages/orders/orders' });
  },

  goService() {
    wx.switchTab({ url: '/pages/service/service' });
  },

  onCardTap(e) {
    if (!e.currentTarget.dataset.signed) return;
    this.goOrders();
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
