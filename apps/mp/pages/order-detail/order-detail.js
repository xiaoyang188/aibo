const { request } = require('../../utils/api');
const { absUrl } = require('../../utils/url');
const { waitMinLoading } = require('../../utils/loading');
const { formatTime } = require('../../utils/time');
const { openRemoteFile, extFromPath } = require('../../utils/open-file');
const { mapOrderDevices } = require('../../utils/order-devices');

const { shareAppMessage, shareTimeline } = require('../../utils/share');

function contractName(url, contractNo, fileKey) {
  if (!url && !fileKey) return '';
  const no = contractNo || 'ORD';
  const hints = [fileKey, url];
  for (let i = 0; i < hints.length; i += 1) {
    const ext = extFromPath(hints[i]);
    if (ext) return `租赁合同-${no}.${ext}`;
  }
  return `租赁合同-${no}.pdf`;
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
          const deviceView = mapOrderDevices(item);
          this.setData({
            order: {
              ...item,
              ...deviceView,
              contractUrl: absUrl(item.contractUrl),
              installProofUrl: absUrl(item.installProofUrl),
              signedAtText: formatTime(item.signedAt),
              installedAtText: formatTime(item.installedAt),
              createdAtText: formatTime(item.createdAt),
            },
            contractFileName: contractName(
              item.contractUrl,
              item.contractNo,
              item.contractKey
            ),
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
    const order = this.data.order;
    openRemoteFile(order && order.contractUrl, {
      emptyTip: '暂无合同附件',
      name: this.data.contractFileName,
      fileKey: order && order.contractKey,
    });
  },

  onPreviewProof() {
    const order = this.data.order;
    openRemoteFile(order && order.installProofUrl, {
      emptyTip: '暂无装机凭证',
      fileKey: order && order.installProofKey,
    });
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
