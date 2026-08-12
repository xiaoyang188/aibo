const { request } = require('../../utils/api');
const { getAccessToken } = require('../../utils/auth');
const { waitMinLoading } = require('../../utils/loading');
const { formatTime } = require('../../utils/time');
const { mapOrderDevices } = require('../../utils/order-devices');

const PAGE_SIZE = 20;

function statusHint(status) {
  if (status === 'pending_install') return '商务将安排上门装机';
  if (status === 'cancelled') return '订单已取消';
  if (status === 'done') return '履约已完成';
  return '设备已装机，可正常使用';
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

    return request({ path: `/v1/mp/orders?${qs}`, auth: true })
      .then((data) => {
        const raw = (data && data.list) || [];
        const mapped = raw.map((item) => {
          const deviceView = mapOrderDevices(item);
          return {
            ...item,
            ...deviceView,
            signedAtText: formatTime(item.signedAt || item.createdAt),
            rentText:
              item.monthlyRent != null ? `¥${item.monthlyRent}/月` : '',
            statusClass:
              item.status === 'pending_install'
                ? 'pending'
                : item.status === 'cancelled'
                  ? 'cancelled'
                  : 'installed',
            statusHint: statusHint(item.status),
          };
        });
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

  onOrderTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/order-detail/order-detail?id=${id}` });
  },

  goLogin() {
    getApp().globalData.loginRedirect = '/pages/orders/orders';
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
