const TOKEN_KEY = 'aibo_mp_access_token';
const REFRESH_KEY = 'aibo_mp_refresh_token';

function getAccessToken() {
  return wx.getStorageSync(TOKEN_KEY) || '';
}

function setTokens(tokens) {
  if (!tokens) return;
  if (tokens.accessToken) wx.setStorageSync(TOKEN_KEY, tokens.accessToken);
  if (tokens.refreshToken) wx.setStorageSync(REFRESH_KEY, tokens.refreshToken);
}

function clearTokens() {
  wx.removeStorageSync(TOKEN_KEY);
  wx.removeStorageSync(REFRESH_KEY);
}

module.exports = {
  getAccessToken,
  setTokens,
  clearTokens,
};
