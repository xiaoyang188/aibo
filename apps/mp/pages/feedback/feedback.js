const { request } = require('../../utils/api');
const { getAccessToken } = require('../../utils/auth');
const { isValidMobilePhone } = require('../../utils/phone');

const TYPE_OPTIONS = [
  { value: 'feature', label: '功能建议' },
  { value: 'experience', label: '体验问题' },
  { value: 'other', label: '其他' },
];

const { shareAppMessage, shareTimeline } = require('../../utils/share');
Page({
  data: {
    types: TYPE_OPTIONS,
    type: 'feature',
    content: '',
    contentLen: 0,
    contact: '',
    submitting: false,
    success: false,
  },

  onType(e) {
    const type = e.currentTarget.dataset.type;
    if (!type) return;
    this.setData({ type });
  },

  onContent(e) {
    const content = e.detail.value || '';
    this.setData({ content, contentLen: content.length });
  },

  onContact(e) {
    this.setData({ contact: String(e.detail.value || '').slice(0, 64) });
  },

  onSubmit() {
    if (!this.data.type) {
      wx.showToast({ title: '请选择反馈类型', icon: 'none' });
      return;
    }
    const content = (this.data.content || '').trim();
    if (content.length < 5) {
      wx.showToast({ title: '请填写至少 5 个字', icon: 'none' });
      return;
    }
    const contact = (this.data.contact || '').trim();
    if (contact && /^\d{11}$/.test(contact) && !isValidMobilePhone(contact)) {
      wx.showToast({ title: '请填写正确的11位手机号', icon: 'none' });
      return;
    }
    if (this.data.submitting) return;
    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中', mask: true });
    request({
      path: '/v1/mp/feedback',
      method: 'POST',
      auth: !!getAccessToken(),
      data: {
        type: this.data.type,
        content,
        contact: (this.data.contact || '').trim() || undefined,
      },
    })
      .then(() => {
        this.setData({ success: true });
      })
      .catch((e) => {
        wx.showToast({ title: (e && e.message) || '提交失败', icon: 'none' });
      })
      .finally(() => {
        wx.hideLoading();
        this.setData({ submitting: false });
      });
  },

  goHistory() {
    wx.navigateTo({ url: '/pages/feedback-list/feedback-list' });
  },

  goMine() {
    wx.switchTab({ url: '/pages/mine/mine' });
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
