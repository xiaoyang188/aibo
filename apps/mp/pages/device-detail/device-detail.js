const { request } = require('../../utils/api');
const { absUrl } = require('../../utils/url');
const { computeNavMetrics } = require('../../utils/nav');
const { waitMinLoading } = require('../../utils/loading');
const { getAccessToken } = require('../../utils/auth');
const cart = require('../../utils/cart');

const { shareAppMessage, shareTimeline } = require('../../utils/share');
Page({
  data: {
    id: '',
    navTitle: '设备详情',
    navTotalHeight: 64,
    loading: true,
    device: null,
    detailNodes: '',
    adding: false,
  },

  onLoad(query) {
    const metrics = computeNavMetrics();
    this.setData({ navTotalHeight: metrics.navTotalHeight });
    const id = (query && query.id) || '';
    if (!id) {
      this.setData({ loading: false });
      wx.showToast({ title: '设备不存在', icon: 'none' });
      return;
    }
    this.setData({ id });
    this.loadDetail(id);
  },

  loadDetail(id) {
    const startedAt = Date.now();
    this.setData({ loading: true });
    return request({ path: `/v1/mp/devices/${encodeURIComponent(id)}` })
      .then((item) => {
        const html = (item && item.detailHtml) || '';
        return waitMinLoading(startedAt).then(() => {
          this.setData({
            device: {
              ...item,
              coverUrl: absUrl(item.coverUrl),
              regions: item.regions || [],
              specs: Array.isArray(item.specs) ? item.specs : [],
            },
            detailNodes: html,
            navTitle: (item && item.name) || '设备详情',
            loading: false,
          });
        });
      })
      .catch((e) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({ loading: false, device: null, navTitle: '设备详情' });
          wx.showToast({ title: (e && e.message) || '设备不存在或已下架', icon: 'none' });
        })
      );
  },

  goService() {
    wx.switchTab({ url: '/pages/service/service' });
  },

  onAddCart() {
    const d = this.data.device;
    if (!d || !d.id) {
      wx.showToast({ title: '设备未加载', icon: 'none' });
      return;
    }
    if (!getAccessToken()) {
      wx.showModal({
        title: '需要登录',
        content: '登录后可将设备同步到云端清单，换机也能查看。',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            cart.goLogin(`/pages/device-detail/device-detail?id=${encodeURIComponent(d.id)}`);
          }
        },
      });
      return;
    }
    if (this.data.adding) return;
    this.setData({ adding: true });
    wx.showLoading({ title: '加入中', mask: true });
    cart
      .add({
        id: d.id,
        name: d.name,
        categoryName: d.categoryName,
        monthlyRent: d.monthlyRent,
        coverUrl: d.coverUrl,
      })
      .then(() => {
        wx.showModal({
          title: '已加入清单',
          content: `「${d.name}」已加入待租赁清单`,
          confirmText: '去清单',
          cancelText: '继续浏览',
          success: (res) => {
            if (res.confirm) {
              wx.switchTab({ url: '/pages/cart/cart' });
            }
          },
        });
      })
      .catch((e) => {
        if (e && e.code === 'NEED_LOGIN') {
          cart.goLogin(`/pages/device-detail/device-detail?id=${encodeURIComponent(d.id)}`);
          return;
        }
        wx.showToast({ title: (e && e.message) || '加入失败', icon: 'none' });
      })
      .finally(() => {
        this.setData({ adding: false });
        wx.hideLoading();
      });
  },

  onConsult() {
    const d = this.data.device;
    if (!d || !d.id) {
      wx.showToast({ title: '设备未加载', icon: 'none' });
      return;
    }
    getApp().globalData.leadDraft = {
      scene: 'device',
      devices: [
        {
          id: d.id,
          name: d.name,
          qty: 1,
          monthlyRent: d.monthlyRent,
          categoryName: d.categoryName,
        },
      ],
      clearIds: [],
    };
    wx.navigateTo({ url: '/pages/lead-form/lead-form' });
  },

  onShareAppMessage() {
    const d = this.data.device;
    const id = this.data.id || (d && d.id) || '';
    return shareAppMessage({
      title: d && d.name ? d.name + ' · 矮萝卜租赁' : '矮萝卜 · 设备详情',
      path: id
        ? '/pages/device-detail/device-detail?id=' + id
        : '/pages/index/index',
      imageUrl: (d && d.coverUrl) || '',
    });
  },
  onShareTimeline() {
    const d = this.data.device;
    const id = this.data.id || (d && d.id) || '';
    return shareTimeline({
      title: d && d.name ? d.name + ' · 矮萝卜租赁' : '矮萝卜 · 设备详情',
      query: id ? 'id=' + id : '',
      imageUrl: (d && d.coverUrl) || '',
    });
  },
});
