const cart = require('../../utils/cart');

Page({
  data: {
    list: [],
    empty: true,
    allChecked: false,
    selectedCount: 0,
    totalRent: 0,
  },

  onShow() {
    this.refresh();
  },

  onPullDownRefresh() {
    this.refresh();
    wx.stopPullDownRefresh();
  },

  refresh() {
    const list = cart.list();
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
    });
  },

  onToggleItem(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.list.find((x) => x.id === id);
    if (!item) return;
    cart.setChecked(id, !item.checked);
    this.refresh();
  },

  onToggleAll() {
    cart.setAllChecked(!this.data.allChecked);
    this.refresh();
  },

  onRemove(e) {
    const id = e.currentTarget.dataset.id;
    const name = e.currentTarget.dataset.name || '该设备';
    wx.showModal({
      title: '删除设备',
      content: `确认将「${name}」移出清单？`,
      success: (res) => {
        if (!res.confirm) return;
        cart.remove(id);
        this.refresh();
      },
    });
  },

  onQtyChange(e) {
    const id = e.currentTarget.dataset.id;
    const delta = Number(e.currentTarget.dataset.delta) || 0;
    const item = this.data.list.find((x) => x.id === id);
    if (!item) return;
    const next = (Number(item.qty) || 1) + delta;
    if (next < 1) {
      wx.showModal({
        title: '删除设备',
        content: `确认将「${item.name || '该设备'}」移出清单？`,
        success: (res) => {
          if (!res.confirm) return;
          cart.remove(id);
          this.refresh();
        },
      });
      return;
    }
    cart.updateQty(id, next);
    this.refresh();
  },

  goDevices() {
    wx.switchTab({ url: '/pages/devices/devices' });
  },

  onSubmit() {
    const selected = cart.selected();
    if (!selected.length) {
      wx.showToast({ title: '请先勾选设备', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '提交清单',
      content: '确认提交选中的设备租赁意向？提交后商务顾问将联系您确认方案，不会直接生成订单。',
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
        wx.navigateTo({ url: '/pages/lead-form/lead-form' });
      },
    });
  },
});
