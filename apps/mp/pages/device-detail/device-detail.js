const { request } = require('../../utils/api');
const { absUrl } = require('../../utils/url');
const { computeNavMetrics } = require('../../utils/nav');
const { waitMinLoading } = require('../../utils/loading');
const { getAccessToken } = require('../../utils/auth');
const { hasRichHtmlContent } = require('../../utils/rich-html');
const { buildDeviceGallery } = require('../../utils/device-gallery');
const cart = require('../../utils/cart');

const { shareAppMessage, shareTimeline } = require('../../utils/share');

function formatRent(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  return n % 1 === 0 ? String(n) : n.toFixed(2);
}

Page({
  data: {
    id: '',
    navTitle: '设备详情',
    navTotalHeight: 64,
    loading: true,
    device: null,
    gallery: [],
    galleryCurrent: 0,
    galleryAutoplay: true,
    detailHtml: '',
    hasDetail: false,
    adding: false,
    rentPrice: '0',
    regionsText: '',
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
        const detailHtml = (item && item.detailHtml) || '';
        const gallery = buildDeviceGallery(item);
        const coverUrl =
          absUrl(item.coverUrl) ||
          (gallery.find((g) => g.type === 'image') || {}).url ||
          '';
        return waitMinLoading(startedAt).then(() => {
          const regions = item.regions || [];
          this.setData({
            device: {
              ...item,
              coverUrl,
              regions,
              specs: Array.isArray(item.specs) ? item.specs : [],
            },
            gallery,
            galleryCurrent: 0,
            // 首帧是视频时勿自动轮播，避免一进页就抢带宽下视频
            galleryAutoplay:
              gallery.length > 1 &&
              !(gallery[0] && gallery[0].type === 'video'),
            detailHtml,
            hasDetail: hasRichHtmlContent(detailHtml),
            navTitle: (item && item.name) || '设备详情',
            rentPrice: formatRent(item.monthlyRent),
            regionsText: regions.join('、'),
            loading: false,
          });
        });
      })
      .catch((e) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({
            loading: false,
            device: null,
            gallery: [],
            navTitle: '设备详情',
          });
          wx.showToast({ title: (e && e.message) || '设备不存在或已下架', icon: 'none' });
        })
      );
  },

  onGalleryChange(e) {
    const current = Number((e.detail && e.detail.current) || 0);
    this.setData({ galleryCurrent: current });
  },

  onPreviewImage(e) {
    const url = e.currentTarget.dataset.url;
    const images = (this.data.gallery || [])
      .filter((item) => item.type === 'image')
      .map((item) => item.url);
    if (!url || !images.length) return;
    wx.previewImage({ current: url, urls: images });
  },

  onVideoPlay() {
    this.setData({ galleryAutoplay: false });
  },

  onVideoEnded() {
    if ((this.data.gallery || []).length > 1) {
      this.setData({ galleryAutoplay: true });
    }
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
    if (!getAccessToken()) {
      cart.goLogin('/pages/lead-form/lead-form');
      return;
    }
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
