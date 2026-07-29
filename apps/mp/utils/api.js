const app = getApp();

function request({ path, method = 'GET', data, token }) {
  const header = {
    'Content-Type': 'application/json',
  };
  if (token) {
    header.Authorization = `Bearer ${token}`;
  }
  return new Promise((resolve, reject) => {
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
