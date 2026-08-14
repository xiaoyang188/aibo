/** 中国大陆手机号：1 开头，第二位 3–9，共 11 位 */
function isValidMobilePhone(value) {
  const phone = String(value || '').trim();
  return /^1[3-9]\d{9}$/.test(phone);
}

module.exports = {
  isValidMobilePhone,
};
