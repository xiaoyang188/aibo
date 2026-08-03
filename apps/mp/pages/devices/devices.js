const { request } = require('../../utils/api');
const { absUrl } = require('../../utils/url');
const { waitMinLoading } = require('../../utils/loading');
const {
  getStoredCity,
  cityLabel,
  fetchCities,
  pickCity,
} = require('../../utils/city');

const PAGE_SIZE = 10;

Page({
  data: {
    city: '深圳',
    cityLabel: '深圳市',
    keyword: '',
    categoryId: '',
    categories: [],
    sort: '',
    list: [],
    page: 1,
    total: 0,
    loading: true,
    loadingMore: false,
    hasMore: true,
    empty: false,
  },

  onLoad() {
    const city = getStoredCity();
    this.setData({ city, cityLabel: cityLabel(city) });
    this._cities = null;
    fetchCities().then((cities) => {
      this._cities = cities;
    });
    this.loadCategories();
  },

  onShow() {
    const city = getStoredCity();
    if (city !== this.data.city) {
      this.setData({ city, cityLabel: cityLabel(city) });
      this._loadedOnce = false;
    }
    this.applyPendingQuery();
  },

  onPullDownRefresh() {
    this.reload()
      .catch(() => {})
      .finally(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (!this.data.hasMore || this.data.loading || this.data.loadingMore) return;
    this.loadList({ append: true });
  },

  /** 首页 switchTab 带入的 keyword */
  applyPendingQuery() {
    const app = getApp();
    const q = (app.globalData && app.globalData.deviceQuery) || null;
    if (!q) {
      if (!this._loadedOnce) {
        this._loadedOnce = true;
        this.reload();
      }
      return;
    }
    app.globalData.deviceQuery = null;
    const keyword = (q.keyword || '').trim();
    this.setData({ keyword, categoryId: '', sort: '' });
    this._loadedOnce = true;
    this.reload();
  },

  loadCategories() {
    return request({ path: '/v1/mp/device-categories' })
      .then((data) => {
        this.setData({ categories: (data && data.list) || [] });
      })
      .catch(() => {
        this.setData({ categories: [] });
      });
  },

  reload() {
    this.setData({ page: 1, list: [], hasMore: true, empty: false, loading: true });
    return this.loadList({ append: false });
  },

  buildQuery(page) {
    const parts = [`page=${page}`, `pageSize=${PAGE_SIZE}`];
    const kw = (this.data.keyword || '').trim();
    if (kw) parts.push(`keyword=${encodeURIComponent(kw)}`);
    if (this.data.categoryId) {
      parts.push(`categoryId=${encodeURIComponent(this.data.categoryId)}`);
    }
    if (this.data.sort) parts.push(`sort=${encodeURIComponent(this.data.sort)}`);
    const city = (this.data.city || getStoredCity() || '').trim();
    if (city) parts.push(`city=${encodeURIComponent(city)}`);
    return parts.join('&');
  },

  loadList({ append }) {
    const page = append ? this.data.page + 1 : 1;
    const loadingKey = append ? 'loadingMore' : 'loading';
    const startedAt = Date.now();
    this.setData({ [loadingKey]: true });

    return request({ path: `/v1/mp/devices?${this.buildQuery(page)}` })
      .then((data) => {
        const raw = (data && data.list) || [];
        const mapped = raw.map((item) => ({
          ...item,
          coverUrl: absUrl(item.coverUrl),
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

  onKeyword(e) {
    this.setData({ keyword: e.detail.value });
  },

  onSearch() {
    this.reload();
  },

  onCategory(e) {
    const id = e.currentTarget.dataset.id || '';
    if (id === this.data.categoryId) return;
    this.setData({ categoryId: id });
    this.reload();
  },

  onSort(e) {
    const sort = e.currentTarget.dataset.sort || '';
    if (sort === this.data.sort) return;
    this.setData({ sort });
    this.reload();
  },

  async onCity() {
    try {
      const cities = this._cities || (await fetchCities());
      this._cities = cities;
      const city = await pickCity(cities);
      this.setData({ city, cityLabel: cityLabel(city) });
      this.reload();
    } catch (e) {
      /* 用户取消 */
    }
  },

  onDeviceTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/device-detail/device-detail?id=${id}` });
  },
});
