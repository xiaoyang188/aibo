const { computeNavMetrics } = require('../../utils/nav');

Component({
  properties: {
    title: { type: String, value: '' },
    /** 非 Tab 页显示返回 */
    showBack: { type: Boolean, value: false },
    background: { type: String, value: '#ffffff' },
    /** 标题颜色 */
    color: { type: String, value: '#12141a' },
  },

  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    navTotalHeight: 64,
    menuHeight: 32,
    capsulePadRight: 100,
  },

  lifetimes: {
    attached() {
      this.setData(computeNavMetrics());
    },
  },

  methods: {
    onBack() {
      const pages = getCurrentPages();
      if (pages.length > 1) {
        wx.navigateBack({ delta: 1 });
        return;
      }
      wx.switchTab({ url: '/pages/index/index' });
    },
  },
});
