const { request } = require('../../utils/api');
const {
  getAccessToken,
  getCachedUser,
  clearTokens,
} = require('../../utils/auth');

Page({
  data: {
    profile: null,
    initial: '微',
    unreadCount: 0,
    unreadLabel: '',
  },

  onShow() {
    this.loadProfile();
  },

  async loadProfile() {
    if (!getAccessToken()) {
      this.setData({
        profile: null,
        initial: '微',
        unreadCount: 0,
        unreadLabel: '',
      });
      return;
    }
    const cached = getCachedUser();
    if (cached) {
      this.setData({
        profile: cached,
        initial: (cached.nickname || '微').slice(0, 1),
      });
    }
    try {
      const profile = await request({ path: '/v1/mp/user/profile', auth: true });
      this.setData({
        profile,
        initial: (profile.nickname || '微').slice(0, 1),
      });
      this.loadUnread();
    } catch (e) {
      clearTokens();
      this.setData({
        profile: null,
        initial: '微',
        unreadCount: 0,
        unreadLabel: '',
      });
    }
  },

  loadUnread() {
    if (!getAccessToken()) return;
    request({ path: '/v1/mp/messages?page=1&pageSize=50', auth: true })
      .then((data) => {
        const list = (data && data.list) || [];
        const unreadCount = list.filter((x) => x.unread).length;
        this.setData({
          unreadCount,
          unreadLabel: unreadCount > 99 ? '99+' : String(unreadCount),
        });
      })
      .catch(() => {
        this.setData({ unreadCount: 0, unreadLabel: '' });
      });
  },

  goLoginPage() {
    wx.navigateTo({ url: '/pages/login/login' });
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
          initial: '微',
          unreadCount: 0,
          unreadLabel: '',
        });
        wx.showToast({ title: '已退出', icon: 'none' });
      },
    });
  },
});
