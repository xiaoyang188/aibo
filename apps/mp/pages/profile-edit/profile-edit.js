const { request } = require('../../utils/api');
const { getAccessToken, setCachedUser } = require('../../utils/auth');
const { uploadFile } = require('../../utils/upload');
const { pickAvatarUrl } = require('../../utils/profile');
const brand = require('../../utils/brand');

const GENDER_OPTIONS = [
  { value: 0, label: '保密' },
  { value: 1, label: '男' },
  { value: 2, label: '女' },
];

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

Page({
  data: {
    loaded: false,
    saving: false,
    nickname: '',
    avatarPreview: brand.defaultAvatarUrl,
    avatarKey: '',
    avatarDirty: false,
    genderIndex: 0,
    genderLabels: GENDER_OPTIONS.map((x) => x.label),
    birthday: '',
    phoneMask: '',
    today: todayStr(),
    birthdayStart: '1900-01-01',
  },

  onLoad() {
    if (!getAccessToken()) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    this.loadProfile();
  },

  async loadProfile() {
    wx.showLoading({ title: '加载中', mask: true });
    try {
      const profile = await request({ path: '/v1/mp/user/profile', auth: true });
      const genderIndex = Math.max(
        0,
        GENDER_OPTIONS.findIndex((x) => x.value === Number(profile.gender))
      );
      this.setData({
        loaded: true,
        nickname: profile.nickname || '',
        avatarPreview: pickAvatarUrl(profile),
        avatarKey: profile.avatarKey || '',
        avatarDirty: false,
        genderIndex: genderIndex >= 0 ? genderIndex : 0,
        birthday: profile.birthday || '',
        phoneMask: profile.phoneMask || '',
      });
    } catch (e) {
      wx.showToast({ title: e.message || '加载失败', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1200);
    } finally {
      wx.hideLoading();
    }
  },

  onChooseAvatar(e) {
    const tempPath = e.detail && e.detail.avatarUrl;
    if (!tempPath) return;
    this.setData({
      avatarPreview: tempPath,
      avatarDirty: true,
    });
  },

  onNickname(e) {
    this.setData({ nickname: e.detail.value || '' });
  },

  onGenderChange(e) {
    const index = Number(e.detail.value);
    if (Number.isNaN(index)) return;
    this.setData({ genderIndex: index });
  },

  onBirthdayChange(e) {
    this.setData({ birthday: e.detail.value || '' });
  },

  async onSave() {
    if (this.data.saving) return;
    const nickname = (this.data.nickname || '').trim();
    if (!nickname) {
      wx.showToast({ title: '请填写昵称', icon: 'none' });
      return;
    }

    this.setData({ saving: true });
    wx.showLoading({ title: '保存中', mask: true });

    try {
      let avatarKey = this.data.avatarKey;
      if (this.data.avatarDirty) {
        const uploaded = await uploadFile(this.data.avatarPreview, 'avatar');
        avatarKey = uploaded.key || '';
      }

      const body = {
        nickname,
        gender: GENDER_OPTIONS[this.data.genderIndex].value,
        birthday: this.data.birthday || '',
      };
      if (this.data.avatarDirty) {
        body.avatarKey = avatarKey;
      }

      const profile = await request({
        path: '/v1/mp/user/profile',
        method: 'PATCH',
        data: body,
        auth: true,
      });

      setCachedUser(profile);
      wx.showToast({ title: '已保存', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (e) {
      wx.showToast({ title: e.message || '保存失败', icon: 'none' });
    } finally {
      wx.hideLoading();
      this.setData({ saving: false });
    }
  },
});
