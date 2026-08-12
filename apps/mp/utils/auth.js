const TOKEN_KEY = 'aibo_mp_access_token';
const REFRESH_KEY = 'aibo_mp_refresh_token';
const USER_KEY = 'aibo_mp_user';

function getAccessToken() {
  return wx.getStorageSync(TOKEN_KEY) || '';
}

function getRefreshToken() {
  return wx.getStorageSync(REFRESH_KEY) || '';
}

function getCachedUser() {
  return wx.getStorageSync(USER_KEY) || null;
}

/** 兼容扁平 { accessToken } 与嵌套 { tokens: { accessToken } } */
function setTokens(payload) {
  if (!payload) return;
  const tokens = payload.tokens || payload;
  if (tokens.accessToken) wx.setStorageSync(TOKEN_KEY, tokens.accessToken);
  if (tokens.refreshToken) wx.setStorageSync(REFRESH_KEY, tokens.refreshToken);
  const user = payload.user || tokens.user;
  if (user) wx.setStorageSync(USER_KEY, user);
}

function setCachedUser(user) {
  if (user) wx.setStorageSync(USER_KEY, user);
}

function clearTokens() {
  wx.removeStorageSync(TOKEN_KEY);
  wx.removeStorageSync(REFRESH_KEY);
  wx.removeStorageSync(USER_KEY);
}

module.exports = {
  getAccessToken,
  getRefreshToken,
  getCachedUser,
  setTokens,
  setCachedUser,
  clearTokens,
};
