const { getAccessToken } = require('./auth');

function uploadFile(filePath, category = 'avatar') {
  const app = getApp();
  const token = getAccessToken();
  if (!token) {
    return Promise.reject(new Error('请先登录'));
  }
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${app.globalData.apiBase}/v1/common/upload`,
      filePath,
      name: 'file',
      formData: { category },
      header: {
        Authorization: `Bearer ${token}`,
      },
      success(res) {
        let body = {};
        try {
          body = JSON.parse(res.data || '{}');
        } catch (_) {
          reject(new Error('上传响应解析失败'));
          return;
        }
        if (body.code === 0 && body.data) {
          resolve(body.data);
          return;
        }
        reject(new Error(body.msg || '上传失败'));
      },
      fail(err) {
        reject(err);
      },
    });
  });
}

module.exports = {
  uploadFile,
};
