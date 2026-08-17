const { request } = require('../../utils/api');
const { getAccessToken, getCachedUser, clearTokens } = require('../../utils/auth');
const { absUrl } = require('../../utils/url');
const { computeNavMetrics } = require('../../utils/nav');
const { waitMinLoading } = require('../../utils/loading');
const {
  getStoredCity,
  cityQueryValue,
  // locateByGetLocation,
  chooseCityByMap,
  shouldShowCityTip,
  dismissCityTip,
} = require('../../utils/city');
const { shareAppMessage, shareTimeline } = require('../../utils/share');

Page({
  data: {
    city: '全国',
    cityTip: false,
    keyword: '',
    banners: [],
    solutions: [],
    devices: [],
    hotline: '400-888-6688',
    profile: null,
    loading: true,
    statusBarHeight: 20,
    navBarHeight: 44,
    navTotalHeight: 64,
    menuHeight: 32,
    capsulePadRight: 100,
  },

  onLoad() {
    this.setData({
      ...computeNavMetrics(),
      city: getStoredCity(),
      cityTip: shouldShowCityTip(),
    });
    // 进入首页暂不自动定位
    // this.bootstrapLocation();
  },

  onShow() {
    const city = getStoredCity();
    const tip = shouldShowCityTip();
    const cityChanged = city !== this.data.city;
    if (cityChanged || tip !== this.data.cityTip) {
      this.setData({ city, cityTip: tip });
    }
    this.refreshProfile();
    if (!this._homeLoaded) {
      this.loadHome();
      return;
    }
    if (cityChanged) {
      this.loadHome({ silent: true });
    }
  },

  /** 进入首页用内置 getLocation 拿坐标；城市名来自上次地图选点或默认全国 */
  // bootstrapLocation() {
  //   locateByGetLocation().then((res) => {
  //     if (res && res.city && res.city !== this.data.city) {
  //       this.setData({ city: res.city });
  //       this.loadHome();
  //     }
  //   });
  // },

  onPullDownRefresh() {
    Promise.all([
      this.refreshProfile(),
      this.loadHome({ silent: true }),
    ]).finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  refreshProfile() {
    const cached = getCachedUser();
    if (!getAccessToken()) {
      this.setData({ profile: null });
      return Promise.resolve();
    }
    if (cached) this.setData({ profile: cached });
    return request({ path: '/v1/mp/user/profile', auth: true })
      .then((profile) => this.setData({ profile }))
      .catch(() => {
        clearTokens();
        this.setData({ profile: null });
      });
  },

  async loadHome(opts = {}) {
    const startedAt = Date.now();
    const city = getStoredCity();
    const silent = !!opts.silent || this._homeLoaded;
    this.setData(silent ? { city } : { loading: true, city });
    const cityFilter = cityQueryValue(city);
    const cityQs = cityFilter ? `&city=${encodeURIComponent(cityFilter)}` : '';
    const HOME_DEVICE_LIMIT = 4;
    try {
      const [ads, sols, home, site] = await Promise.all([
        request({ path: '/v1/web/ads?slot=mp_home_banner' }).catch((err) => {
          console.warn('[home] mp_home_banner 加载失败', err && err.message);
          return { list: [] };
        }),
        request({ path: '/v1/web/solutions?page=1&pageSize=3' }).catch(() => ({ list: [] })),
        request({ path: '/v1/web/home' }).catch(() => ({})),
        request({ path: '/v1/web/site-config' }).catch(() => ({})),
      ]);
      const recommendIds = ((home && home.deviceIds) || [])
        .map((id) => String(id || '').trim())
        .filter(Boolean)
        .slice(0, HOME_DEVICE_LIMIT);
      const deviceQs = recommendIds.length
        ? `page=1&pageSize=${HOME_DEVICE_LIMIT}&ids=${encodeURIComponent(recommendIds.join(','))}${cityQs}`
        : `page=1&pageSize=${HOME_DEVICE_LIMIT}${cityQs}`;
      const devices = await request({ path: `/v1/mp/devices?${deviceQs}` }).catch(() => ({
        list: [],
      }));
      if (!silent) await waitMinLoading(startedAt);
      this._homeLoaded = true;
      const banners = ((ads && ads.list) || []).map((item) => ({
        ...item,
        imageUrl: absUrl(item.imageUrl),
      }));
      if (!banners.length) {
        console.info(
          '[home] 小程序轮播为空：请在后台「广告管理」选择广告位「小程序 · 首页轮播」并投放',
        );
      }
      const deviceMap = {};
      ((devices && devices.list) || []).forEach((item) => {
        deviceMap[item.id] = item;
      });
      const ordered = recommendIds.length
        ? recommendIds.map((id) => deviceMap[id]).filter(Boolean)
        : ((devices && devices.list) || []).slice(0, HOME_DEVICE_LIMIT);
      this.setData({
        banners,
        solutions: ((sols && sols.list) || []).map((item) => ({
          ...item,
          coverUrl: absUrl(item.coverUrl),
        })),
        devices: ordered.map((item) => ({
          ...item,
          coverUrl: absUrl(item.coverUrl),
        })),
        hotline: (site && site.bizHotline) || '400-888-6688',
        loading: false,
      });
    } catch (e) {
      if (!silent) await waitMinLoading(startedAt);
      this.setData({ loading: false });
      wx.showToast({ title: e.message || '加载失败', icon: 'none' });
    }
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value });
  },

  onSearch() {
    const keyword = (this.data.keyword || '').trim();
    if (!keyword) {
      wx.showToast({ title: '请输入型号关键词', icon: 'none' });
      return;
    }
    getApp().globalData.deviceQuery = { keyword };
    wx.switchTab({ url: '/pages/devices/devices' });
  },

  /** 点击左上角：微信内置地图选点 chooseLocation */
  async onCity() {
    dismissCityTip();
    this.setData({ cityTip: false });
    try {
      const city = await chooseCityByMap();
      this.setData({ city, cityTip: false });
      this.loadHome({ silent: true });
    } catch (e) {
      /* 用户取消 */
    }
  },

  onBannerTap(e) {
    const url = (e.currentTarget.dataset.url || '').trim();
    if (!url) {
      this.goSolutions();
      return;
    }
    if (url.startsWith('/pages/')) {
      if (
        url.indexOf('/pages/index/') === 0 ||
        url.indexOf('/pages/devices/') === 0 ||
        url.indexOf('/pages/cart/') === 0 ||
        url.indexOf('/pages/service/') === 0 ||
        url.indexOf('/pages/mine/') === 0
      ) {
        wx.switchTab({ url: url.split('?')[0] });
      } else {
        wx.navigateTo({ url });
      }
      return;
    }
    this.goSolutions();
  },

  goDevices() {
    wx.switchTab({ url: '/pages/devices/devices' });
  },

  goCart() {
    wx.switchTab({ url: '/pages/cart/cart' });
  },

  goOrders() {
    wx.navigateTo({ url: '/pages/orders/orders' });
  },

  goService() {
    wx.switchTab({ url: '/pages/service/service' });
  },

  onCallService() {
    this.goService();
  },

  onSolutionTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) {
      wx.showToast({ title: '方案不存在', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: `/pages/solution-detail/solution-detail?id=${id}` });
  },

  goSolutions() {
    wx.navigateTo({ url: '/pages/solutions/solutions' });
  },

  onDeviceTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) {
      wx.showToast({ title: '设备不存在', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: `/pages/device-detail/device-detail?id=${id}` });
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
