const { request } = require('../../utils/api');
const { absUrl } = require('../../utils/url');
const { waitMinLoading } = require('../../utils/loading');

function formatTime(v) {
  if (!v) return '';
  const s = String(v).replace('T', ' ');
  return s.length >= 16 ? s.slice(0, 16) : s.slice(0, 10);
}

Page({
  data: {
    id: '',
    loading: true,
    order: null,
    bannerClass: 'pending',
    bannerDesc: '',
  },

  onLoad(query) {
    const id = (query && query.id) || '';
    if (!id) {
      this.setData({ loading: false });
      wx.showToast({ title: '订单不存在', icon: 'none' });
      return;
    }
    this.setData({ id });
    this.loadDetail(id);
  },

  loadDetail(id) {
    const startedAt = Date.now();
    this.setData({ loading: true });
    return request({
      path: `/v1/mp/orders/${encodeURIComponent(id)}`,
      auth: true,
    })
      .then((item) => {
        const status = item.status;
        let bannerClass = 'installed';
        let bannerDesc = '设备已装机，如有问题请联系客服或对账商务。';
        if (status === 'pending_install') {
          bannerClass = 'pending';
          bannerDesc = '合同已签约，等待上门装机。装机完成后进度将更新。';
        } else if (status === 'cancelled') {
          bannerClass = 'cancelled';
          bannerDesc = '该订单已取消。';
        } else if (status === 'done') {
          bannerDesc = '订单已完成履约。';
        }

        return waitMinLoading(startedAt).then(() => {
          this.setData({
            order: {
              ...item,
              contractUrl: absUrl(item.contractUrl),
              installProofUrl: absUrl(item.installProofUrl),
              signedAtText: formatTime(item.signedAt),
              installedAtText: formatTime(item.installedAt),
              createdAtText: formatTime(item.createdAt),
            },
            contractFileName: contractName(item.contractUrl, item.contractNo),
            bannerClass,
            bannerDesc,
            loading: false,
          });
        });
      })
      .catch((e) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({ loading: false, order: null });
          wx.showToast({ title: (e && e.message) || '订单不存在', icon: 'none' });
        })
      );
  },

  onOpenContract() {
    const url = this.data.order && this.data.order.contractUrl;
    if (!url) {
      wx.showToast({ title: '暂无合同附件', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '打开中', mask: true });
    wx.downloadFile({
      url,
      success: (res) => {
        if (res.statusCode !== 200 || !res.tempFilePath) {
          wx.setClipboardData({ data: url });
          wx.showToast({ title: '链接已复制', icon: 'none' });
          return;
        }
        wx.openDocument({
          filePath: res.tempFilePath,
          showMenu: true,
          fail: () => {
            wx.setClipboardData({ data: url });
            wx.showToast({ title: '链接已复制', icon: 'none' });
          },
        });
      },
      fail: () => {
        wx.setClipboardData({ data: url });
        wx.showToast({ title: '链接已复制', icon: 'none' });
      },
      complete: () => wx.hideLoading(),
    });
  },

  onPreviewProof() {
    const url = this.data.order && this.data.order.installProofUrl;
    if (!url) return;
    wx.previewImage({ urls: [url], current: url });
  },

  onCallSales() {
    const phone = this.data.order && this.data.order.salesPhone;
    if (!phone) {
      wx.showToast({ title: '暂无商务电话', icon: 'none' });
      return;
    }
    wx.makePhoneCall({
      phoneNumber: String(phone).replace(/[^\d]/g, ''),
      fail: () => {
        wx.setClipboardData({ data: String(phone) });
        wx.showToast({ title: '号码已复制', icon: 'none' });
      },
    });
  },

  goService() {
    wx.switchTab({ url: '/pages/service/service' });
  },

  goMessages() {
    wx.navigateTo({ url: '/pages/messages/messages' });
  },
});
