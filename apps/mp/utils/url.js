/** 相对路径补全为绝对 URL（封面、Banner 等） */
function absUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const app = getApp();
  const base = (app.globalData.apiBase || '').replace(/\/$/, '');
  if (url.startsWith('/')) return `${base}${url}`;
  return url;
}

module.exports = { absUrl };
