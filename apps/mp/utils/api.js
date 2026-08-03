const { getAccessToken, clearTokens } = require('./auth');

function request({ path, method = 'GET', data, token, auth = false }) {
  const header = {
    'Content-Type': 'application/json',
  };
  const access = token || (auth ? getAccessToken() : '');
  if (access) {
    header.Authorization = `Bearer ${access}`;
  }
  return new Promise((resolve, reject) => {
    const app = getApp();
    wx.request({
      url: `${app.globalData.apiBase}${path}`,
      method,
      data,
      header,
      success(res) {
        const body = res.data || {};
        if (body.code === 0) {
          resolve(body.data);
          return;
        }
        if (body.code === 40101 || body.code === 40100 || res.statusCode === 401) {
          clearTokens();
        }
        reject(new Error(body.msg || `业务错误 ${body.code}`));
      },
      fail(err) {
        reject(err);
      },
    });
  });
}

module.exports = {
  request,
};
