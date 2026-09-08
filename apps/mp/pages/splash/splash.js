const brand = require('../../utils/brand');
const { request } = require('../../utils/api');
const { absUrl } = require('../../utils/url');
const { computeNavMetrics } = require('../../utils/nav');

const HOME_TAB = '/pages/index/index';
const SPLASH_SLOTS = ['mp_splash', 'mp_qi'];

function pickSplashImage(list) {
  const item = (list || []).find((ad) => ad && ad.imageUrl);
  return item ? absUrl(item.imageUrl) : '';
}

Page({
  data: {
    imageUrl: brand.splashImage || '',
    remainMs: brand.splashDurationMs || 3000,
    remainSec: Math.ceil((brand.splashDurationMs || 3000) / 1000),
    skipTop: 88,
    skipRight: 12,
  },

  _timer: null,
  _tick: null,
  _leaving: false,

  onLoad() {
    this.layoutSkipBtn();
    this.loadSplashAd();

    const total = Number(brand.splashDurationMs) || 3000;
    const startedAt = Date.now();
    this.setData({
      remainMs: total,
      remainSec: Math.ceil(total / 1000),
    });

    this._tick = setInterval(() => {
      const left = Math.max(0, total - (Date.now() - startedAt));
      this.setData({
        remainMs: left,
        remainSec: Math.max(1, Math.ceil(left / 1000)),
      });
    }, 250);

    this._timer = setTimeout(() => {
      this.leave();
    }, total);
  },

  async loadSplashAd() {
    for (const slot of SPLASH_SLOTS) {
      try {
        const data = await request({
          path: `/v1/web/ads?slot=${encodeURIComponent(slot)}`,
        });
        const url = pickSplashImage(data && data.list);
        if (url) {
          this.setData({ imageUrl: url });
          return;
        }
      } catch (_) {
        /* 无配置时沿用本地兜底图 */
      }
    }
  },

  /** 跳过按钮放在微信胶囊正下方，右对齐 */
  layoutSkipBtn() {
    try {
      const metrics = computeNavMetrics();
      const menu = wx.getMenuButtonBoundingClientRect();
      const gap = 8;
      this.setData({
        skipTop: Math.round((menu.bottom || metrics.navTotalHeight) + gap),
        skipRight: Math.max(10, Math.round(metrics.menuRightGap ?? 12)),
      });
    } catch (_) {
      /* 兜底用默认值 */
    }
  },

  onUnload() {
    this.clearTimers();
  },

  onSkip() {
    this.leave();
  },

  clearTimers() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    if (this._tick) {
      clearInterval(this._tick);
      this._tick = null;
    }
  },

  leave() {
    if (this._leaving) return;
    this._leaving = true;
    this.clearTimers();
    wx.switchTab({
      url: HOME_TAB,
      fail: () => {
        wx.reLaunch({ url: HOME_TAB });
      },
    });
  },
});
