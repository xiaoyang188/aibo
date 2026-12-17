/** HTML 属性里的 &amp; 等实体还原成真实 URL（签名下载链包含 &） */
function decodeAttrUrl(url) {
  return String(url || '')
    .replace(/&amp;/gi, '&')
    .replace(/&#0*38;/g, '&')
    .replace(/&quot;/gi, '"')
    .trim();
}

/** 相对路径补全为绝对 URL（封面、Banner 等） */
function absUrl(url) {
  if (!url) return '';
  const decoded = decodeAttrUrl(url);
  if (!decoded) return '';
  if (/^https?:\/\//i.test(decoded)) return decoded;
  const app = getApp();
  const base = (app.globalData.apiBase || '').replace(/\/$/, '');
  if (decoded.startsWith('/')) return `${base}${decoded}`;
  return decoded;
}

module.exports = { absUrl, decodeAttrUrl };
