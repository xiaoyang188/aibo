const { request } = require('../../utils/api');
const { absUrl } = require('../../utils/url');
const { computeNavMetrics } = require('../../utils/nav');
const { waitMinLoading } = require('../../utils/loading');
const cart = require('../../utils/cart');

Page({
  data: {
    id: '',
    navTitle: '设备详情',
    navTotalHeight: 64,
    loading: true,
    device: null,
    detailNodes: '',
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
    cart.add({
      id: d.id,
      name: d.name,
      categoryName: d.categoryName,
      monthlyRent: d.monthlyRent,
      coverUrl: d.coverUrl,
    });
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
});
