const { getAccessToken } = require('../../utils/auth');
const cart = require('../../utils/cart');

const { shareAppMessage, shareTimeline } = require('../../utils/share');
Page({
  data: {
    list: [],
    empty: true,
    allChecked: false,
    selectedCount: 0,
    totalRent: 0,
    loading: false,
    needLogin: false,
  },

  onShow() {
    this.refresh();
  },

  onPullDownRefresh() {
    this.refresh().finally(() => wx.stopPullDownRefresh());
  },

  refresh() {
    if (!getAccessToken()) {
      this.setData({
        list: [],
        empty: true,
        allChecked: false,
        selectedCount: 0,
        totalRent: 0,
        loading: false,
        needLogin: true,
      });
      return Promise.resolve();
    }

    this.setData({ loading: true, needLogin: false });
    return cart
      .list()
      .then((list) => {
        const selected = list.filter((x) => x.checked);
        const totalRent = selected.reduce(
          (sum, x) => sum + (Number(x.monthlyRent) || 0) * (Number(x.qty) || 1),
          0
        );
        this.setData({
          list,
          empty: list.length === 0,
          allChecked: list.length > 0 && selected.length === list.length,
          selectedCount: selected.length,
          totalRent,
          loading: false,
          needLogin: false,
        });
      })
      .catch((e) => {
        this.setData({ loading: false });
        if (e && e.code === 'NEED_LOGIN') {
          this.setData({ needLogin: true, list: [], empty: true });
          return;
        }
        wx.showToast({ title: (e && e.message) || '加载失败', icon: 'none' });
      });
  },

  onLogin() {
    cart.goLogin('/pages/cart/cart');
  },

  onToggleItem(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.list.find((x) => x.id === id);
    if (!item) return;
    cart
      .setChecked(id, !item.checked)
      .then(() => this.refresh())
      .catch((err) =>
        wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' })
      );
  },

  onToggleAll() {
    cart
      .setAllChecked(!this.data.allChecked)
      .then(() => this.refresh())
      .catch((err) =>
        wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' })
      );
  },

  onRemove(e) {
    const id = e.currentTarget.dataset.id;
    const name = e.currentTarget.dataset.name || '该设备';
    wx.showModal({
      title: '删除设备',
      content: `确认将「${name}」移出清单？`,
      success: (res) => {
        if (!res.confirm) return;
        cart
          .remove(id)
          .then(() => this.refresh())
          .catch((err) =>
            wx.showToast({ title: (err && err.message) || '删除失败', icon: 'none' })
          );
      },
    });
  },

  goDevices() {
    wx.switchTab({ url: '/pages/devices/devices' });
  },

  onSubmit() {
    cart
      .selected()
      .then((selected) => {
        if (!selected.length) {
          wx.showToast({ title: '请先勾选设备', icon: 'none' });
          return;
        }
        wx.showModal({
          title: '提交清单',
          content:
            '确认提交选中的设备租赁意向？提交后商务顾问将联系您确认方案，不会直接生成订单。',
          confirmText: '确认提交',
          success: (res) => {
            if (!res.confirm) return;
            getApp().globalData.leadDraft = {
              scene: 'list',
              devices: selected.map((x) => ({
                id: x.id,
                name: x.name,
                qty: x.qty,
                monthlyRent: x.monthlyRent,
                categoryName: x.categoryName,
              })),
              clearIds: selected.map((x) => x.id),
            };
            if (!getAccessToken()) {
              cart.goLogin('/pages/lead-form/lead-form');
              return;
            }
            wx.navigateTo({ url: '/pages/lead-form/lead-form' });
          },
        });
      })
      .catch((err) => {
        if (err && err.code === 'NEED_LOGIN') {
          this.onLogin();
          return;
        }
        wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' });
      });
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
