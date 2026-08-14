const brand = require('../../utils/brand');
const { computeNavMetrics } = require('../../utils/nav');

const HOME_TAB = '/pages/index/index';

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
