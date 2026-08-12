const { request } = require('../../utils/api');
const {
  getAccessToken,
  getCachedUser,
  clearTokens,
} = require('../../utils/auth');
const { computeNavMetrics } = require('../../utils/nav');
const brand = require('../../utils/brand');
const cart = require('../../utils/cart');
const { shareAppMessage, shareTimeline } = require('../../utils/share');
const { pickDisplayName, pickAvatarUrl } = require('../../utils/profile');

const MINE_TAB_INDEX = 4;

Page({
  data: {
    profile: null,
    displayName: '',
    avatarUrl: brand.defaultAvatarUrl,
    unreadCount: 0,
    unreadLabel: '',
    orderCount: 0,
    cartCount: 0,
    navPadTop: 48,
    logoUrl: brand.logoUrl,
    brandTagline: brand.tagline,
  },

  onLoad() {
    const nav = computeNavMetrics();
    this.setData({ navPadTop: nav.navTotalHeight + 12 });
  },

  onShow() {
    this.loadProfile();
  },

  async loadProfile() {
    if (!getAccessToken()) {
      this.setData({
        profile: null,
        displayName: '',
        avatarUrl: brand.defaultAvatarUrl,
        unreadCount: 0,
        unreadLabel: '',
        orderCount: 0,
        cartCount: 0,
      });
      this.syncUnreadBadge(0, '');
      return;
    }
    const cached = getCachedUser();
    if (cached) {
      this.setData({
        profile: cached,
        displayName: pickDisplayName(cached),
        avatarUrl: pickAvatarUrl(cached),
      });
    }
    try {
      const profile = await request({ path: '/v1/mp/user/profile', auth: true });
      this.setData({
        profile,
        displayName: pickDisplayName(profile),
        avatarUrl: pickAvatarUrl(profile),
      });
      this.loadUnread();
      this.loadStats();
    } catch (e) {
      const errMsg = String((e && (e.errMsg || e.message)) || '');
      if (errMsg.includes('request:fail')) {
        wx.showToast({ title: '无法连接服务器', icon: 'none' });
        return;
      }
      clearTokens();
      this.setData({
        profile: null,
        displayName: '',
        avatarUrl: brand.defaultAvatarUrl,
        unreadCount: 0,
        unreadLabel: '',
        orderCount: 0,
        cartCount: 0,
      });
      this.syncUnreadBadge(0, '');
    }
  },

  loadStats() {
    if (!getAccessToken()) return;
    request({ path: '/v1/mp/orders?page=1&pageSize=1', auth: true })
      .then((data) => {
        this.setData({ orderCount: Number((data && data.total) || 0) });
      })
      .catch(() => {
        this.setData({ orderCount: 0 });
      });
    cart
      .list()
      .then((list) => {
        this.setData({ cartCount: (list && list.length) || 0 });
      })
      .catch(() => {
        this.setData({ cartCount: 0 });
      });
  },

  syncUnreadBadge(unreadCount, unreadLabel) {
    if (unreadCount > 0) {
      wx.setTabBarBadge({ index: MINE_TAB_INDEX, text: unreadLabel });
    } else {
      wx.removeTabBarBadge({ index: MINE_TAB_INDEX });
    }
  },

  loadUnread() {
    if (!getAccessToken()) {
      this.syncUnreadBadge(0, '');
      return;
    }
    request({ path: '/v1/mp/messages/unread-count', auth: true })
      .then((data) => {
        const unreadCount = Number((data && data.count) || 0);
        const unreadLabel = unreadCount > 99 ? '99+' : String(unreadCount);
        this.setData({ unreadCount, unreadLabel });
        this.syncUnreadBadge(unreadCount, unreadLabel);
      })
      .catch(() => {
        this.setData({ unreadCount: 0, unreadLabel: '' });
        this.syncUnreadBadge(0, '');
      });
  },

  goLoginPage() {
    wx.navigateTo({ url: '/pages/login/login' });
  },

  goProfileEdit() {
    wx.navigateTo({ url: '/pages/profile-edit/profile-edit' });
  },

  goCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  },

  goSubmissions() {
    wx.navigateTo({ url: '/pages/submissions/submissions' });
  },

  goOrders() {
    wx.navigateTo({ url: '/pages/orders/orders' });
  },

  goMessages() {
    wx.navigateTo({ url: '/pages/messages/messages' });
  },

  goHelp() {
    wx.navigateTo({ url: '/pages/help/help' });
  },

  goAbout() {
    wx.navigateTo({ url: '/pages/about/about' });
  },

  goFeedback() {
    wx.navigateTo({ url: '/pages/feedback/feedback' });
  },

  goDevices() {
    wx.switchTab({ url: '/pages/devices/devices' });
  },

  onCallService() {
    wx.switchTab({ url: '/pages/service/service' });
  },

  onLogout() {
    wx.showModal({
      title: '退出登录',
      content: '确认退出当前账号？',
      success: (res) => {
        if (!res.confirm) return;
        clearTokens();
        this.setData({
          profile: null,
          displayName: '',
          avatarUrl: brand.defaultAvatarUrl,
          unreadCount: 0,
          unreadLabel: '',
          orderCount: 0,
          cartCount: 0,
        });
        wx.showToast({ title: '已退出', icon: 'none' });
      },
    });
  },

  onShareAppMessage() {
    return shareAppMessage({
      title: brand.shareTitle,
      path: '/pages/index/index',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: brand.shareTitle });
  },
});
